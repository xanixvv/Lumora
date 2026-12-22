
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Activity, LoaderCircle } from "lucide-react";

type ActivityDay = {
  date: string;
  count: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toDateKey(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getIntensity(count: number) {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 6) return 3;
  return 4;
}

export default function ActivityHeatmap() {
  const [days, setDays] = useState<ActivityDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<ActivityDay | null>(null);

  useEffect(() => {
    let active = true;

    async function loadActivity() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();

        const today = new Date();
        const todayUTC = new Date(
          Date.UTC(
            today.getFullYear(),
            today.getMonth(),
            today.getDate()
          )
        );

        const endDate = toDateKey(todayUTC);

        // Start 52 weeks before today.
        const startUTC = new Date(
          todayUTC.getTime() - 364 * DAY_MS
        );

        // Align the first date to Sunday.
        startUTC.setUTCDate(
          startUTC.getUTCDate() - startUTC.getUTCDay()
        );

        const startDate = toDateKey(startUTC);

        const [
          tasksResult,
          habitsResult,
          fitnessResult,
        ] = await Promise.all([
          supabase
            .from("tasks")
            .select("due_date, completed")
            .gte("due_date", startDate)
            .lte("due_date", endDate),

          supabase
            .from("habit_logs")
            .select("completed_on")
            .gte("completed_on", startDate)
            .lte("completed_on", endDate),

          supabase
            .from("fitness_activities")
            .select("activity_date")
            .gte("activity_date", startDate)
            .lte("activity_date", endDate),
        ]);

        if (tasksResult.error) throw tasksResult.error;
        if (habitsResult.error) throw habitsResult.error;
        if (fitnessResult.error) throw fitnessResult.error;

        if (!active) return;

        const activityMap: Record<string, number> = {};

        // Count completed tasks.
        for (const task of tasksResult.data || []) {
          if (task.completed && task.due_date) {
            activityMap[task.due_date] =
              (activityMap[task.due_date] || 0) + 1;
          }
        }

        // Count completed habits.
        for (const habit of habitsResult.data || []) {
          if (habit.completed_on) {
            activityMap[habit.completed_on] =
              (activityMap[habit.completed_on] || 0) + 1;
          }
        }

        // Count fitness activities.
        for (const workout of fitnessResult.data || []) {
          if (workout.activity_date) {
            activityMap[workout.activity_date] =
              (activityMap[workout.activity_date] || 0) + 1;
          }
        }

        const generatedDays: ActivityDay[] = [];

        for (
          let timestamp = startUTC.getTime();
          timestamp <= todayUTC.getTime();
          timestamp += DAY_MS
        ) {
          const date = toDateKey(new Date(timestamp));

          generatedDays.push({
            date,
            count: activityMap[date] || 0,
          });
        }

        setDays(generatedDays);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Could not load activity history."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadActivity();

    return () => {
      active = false;
    };
  }, []);

  const totalActivities = days.reduce(
    (total, day) => total + day.count,
    0
  );

  const activeDays = days.filter(
    (day) => day.count > 0
  ).length;

  const monthLabels = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const weeks: ActivityDay[][] = [];

  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="activity-heatmap">

      <div className="activity-heatmap-header">
        <div>
          <div className="activity-heatmap-title">
            <Activity size={17} />
            Life activity
          </div>

          <p className="activity-heatmap-subtitle">
            Your consistency throughout the year.
          </p>
        </div>

        <div className="activity-heatmap-total">
          <strong>{totalActivities}</strong>
          <span>activities</span>
        </div>
      </div>

      {loading ? (
        <div className="activity-heatmap-loading">
          <LoaderCircle size={18} className="activity-spin" />
          Loading your activity...
        </div>
      ) : error ? (
        <div className="activity-heatmap-error">
          {error}
        </div>
      ) : (
        <>
          <div className="activity-heatmap-stats">
            <div>
              <strong>{activeDays}</strong>
              <span>active days</span>
            </div>

            <div>
              <strong>{days.length}</strong>
              <span>days tracked</span>
            </div>
          </div>

          <div className="activity-heatmap-scroll">
            <div className="activity-heatmap-months">
              {monthLabels.map((month) => (
                <span key={month}>{month}</span>
              ))}
            </div>

            <div className="activity-heatmap-body">
              <div className="activity-heatmap-weekdays">
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
              </div>

              <div className="activity-heatmap-grid">
                {weeks.map((week, weekIndex) => (
                  <div
                    className="activity-heatmap-week"
                    key={weekIndex}
                  >
                    {week.map((day) => (
                      <button
                        key={day.date}
                        type="button"
                        className={`activity-cell level-${getIntensity(
                          day.count
                        )} ${
                          selectedDay?.date === day.date
                            ? "selected"
                            : ""
                        }`}
                        title={`${day.count} activities on ${day.date}`}
                        aria-label={`${day.count} activities on ${day.date}`}
                        onClick={() => setSelectedDay(day)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="activity-heatmap-footer">
            <span>
              {selectedDay
                ? `${selectedDay.count} activities on ${selectedDay.date}`
                : "Select a day to see its activity"}
            </span>

            <div className="activity-heatmap-legend">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`activity-cell level-${level}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
