const dispatchUrl = "https://api.github.com/repos/WiJn13/Learn/actions/workflows/daily_quiz.yml/dispatches";
const shanghaiDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export default {
  async scheduled(event, env) {
    if (!env.GH_WORKFLOW_TOKEN) {
      throw new Error("Missing GH_WORKFLOW_TOKEN");
    }

    const quizDate = shanghaiDate.format(new Date(event.scheduledTime));
    const body = JSON.stringify({ ref: "main", inputs: { scheduled_date: quizDate } });

    for (let attempt = 1; attempt <= 3; attempt++) {
      let response;
      try {
        response = await fetch(dispatchUrl, {
          method: "POST",
          redirect: "manual",
          signal: AbortSignal.timeout(15000),
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${env.GH_WORKFLOW_TOKEN}`,
            "Content-Type": "application/json",
            "User-Agent": "learn-daily-quiz-clock",
            "X-GitHub-Api-Version": "2026-03-10",
          },
          body,
        });
      } catch (error) {
        if (attempt === 3) throw error;
      }

      if (response?.ok) {
        console.log(`GitHub accepted quiz ${quizDate} (HTTP ${response.status}).`);
        return;
      }

      if (response && (response.status < 500 || attempt === 3)) {
        throw new Error(`Quiz ${quizDate}: GitHub returned HTTP ${response.status}`);
      }

      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  },
};
