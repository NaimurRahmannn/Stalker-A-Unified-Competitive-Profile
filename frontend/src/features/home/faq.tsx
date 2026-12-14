import { CalendarDays, ChartNoAxesCombined, Link2, RefreshCw, ShieldCheck } from "lucide-react";
import home from "./home.module.css";
import styles from "./faq.module.css";

const questions = [
  {
    icon: Link2,
    question: "Which platforms can I link?",
    answer: "Sync results from Codeforces, LeetCode and AtCoder or team rankings from CTFtime. You can also link Kaggle and add rankings by hand, or import projects from a Devpost JSON file.",
  },
  {
    icon: RefreshCw,
    question: "How do I update my results?",
    answer: "In your dashboard, open Platforms and select Sync next to an account. Your last results stay visible between updates. Edit manual entries on the Hackathons and Datathons pages.",
  },
  {
    icon: ChartNoAxesCombined,
    question: "Are my ratings combined?",
    answer: "No. Each platform keeps its own rating scale. STALKER totals the problems you’ve solved and contests you’ve entered across coding platforms and flags incomplete totals.",
  },
  {
    icon: ShieldCheck,
    question: "Who can see my profile?",
    answer: "Anyone with your link can see your public details, handles and results without signing in. Hackathon projects and participation records stay private until you publish them individually.",
  },
  {
    icon: CalendarDays,
    question: "Where can I find contests?",
    answer: "Open the contest calendar in your dashboard to see live and upcoming events when the CLIST feed is available. Select a contest to view the details on the organizer’s site.",
  },
];

export function FAQ() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={styles.faq}>
      <div className={home.container}>
        <p className={home.eyebrow}>FAQ</p>
        <h2 id="faq-title" className={home.heading}>Frequently asked questions.</h2>
        <div className={styles.questions}>
          {questions.map(({ icon: Icon, question, answer }, index) => (
            <details key={question} name="faq" open={index === 0}>
              <summary>
                <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                {question}
                <span className={styles.indicator} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
