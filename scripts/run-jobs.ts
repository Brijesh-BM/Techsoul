/**
 * Runs the scheduled jobs once (reminders, stale problems, inactivity, unanswered appeals).
 * Point a scheduler (cron, Task Scheduler, a platform cron) at `npm run jobs` every 15 minutes,
 * or call POST /api/internal/jobs with the CRON_SECRET instead.
 */
import "dotenv/config";
import { runAllJobs } from "../src/modules/jobs/sweeps";

runAllJobs()
  .then((result) => {
    console.log("Jobs finished:", result);
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
