import { Minus, Plus } from "lucide-react";
import styles from "./faq.module.css";

const questions = [
  {
    question: "Which platforms can I connect?",
    answer: "Sync Codeforces, LeetCode, AtCoder, and CTFtime. You can also import Devpost projects from a JSON file and enter your Kaggle rankings manually.",
  },
  {
    question: "How do I refresh my results?",
    answer: "Open Platforms in your dashboard and choose Sync next to a connected account. You can edit manual entries on the Hackathons and Datathons pages.",
  },
  {
    question: "Are my ratings combined?",
    answer: "No. Each platform keeps its own rating scale. You can follow your rating history separately for each platform.",
  },
  {
    question: "Who can see my profile?",
    answer: "Anyone with the link can view your public profile without signing in. Turn off Public profile in Settings to make your profile and portfolio visible only to you.",
  },
  {
    question: "Where can I find upcoming contests?",
    answer: "Open the contest calendar in your dashboard to browse live and upcoming events. Choose a default category in Settings to see your preferred contests first.",
  },
];

export function FAQ() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={styles.faq}>
      <h2 id="faq-title">Frequently asked questions</h2>
      <div className={styles.questions}>
        {questions.map(({ question, answer }, index) => (
          <details key={question} name="faq" open={index === 0}>
            <summary>
              {question}
              <Plus aria-hidden="true" />
              <Minus aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
