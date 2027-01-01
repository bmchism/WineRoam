import AppBar from "../components/AppBar";
import LegalFooter from "../components/LegalFooter";

const FAQS: { q: string; a: string }[] = [
  {
    q: "Do I need an account?",
    a: "No. Pick a spirit, then set up a tasting or join one. Add your email if you want your past tastings to show up when you come back. There is no password.",
  },
  {
    q: "How do I join a tasting?",
    a: "The host shares a link, QR code or join code. Open it, add your name and email, then rate each pour and take the quiz.",
  },
  {
    q: "How do I find my past tastings?",
    a: "Enter the same email you used before and confirm it with the code we send. Your tastings are then saved under it. We store nothing else about you.",
  },
  {
    q: "What does “organic” mean?",
    a: "Wine can legally contain small amounts of organics (sweeteners, coloring, glycerin, oak extract) without disclosure. “Organic” means the bottle is made from grape, water, yeast, and time, nothing added. We focus on these expressions and label them where verified.",
  },
  {
    q: "Are my tasting notes private?",
    a: "Yes. Personal notes are private to you. Reviews are only shared with the community if you explicitly choose to publish them. See our Privacy Policy for details.",
  },
  {
    q: "How much does it cost?",
    a: "The app is free to use.",
  },
  {
    q: "Is Wine Roam affiliated with the brands shown?",
    a: "No. We are independent. Bottle names and labels are trademarks of their owners, shown for identification and education only.",
  },
];

export default function FAQ() {
  return (
    <>
      <AppBar title="FAQ" back />
      <main className="screen info">
        <div className="page-title">
          <span className="kicker">Questions &amp; answers</span>
          <h1>Frequently Asked</h1>
        </div>

        <div className="faq-list">
          {FAQS.map((f) => (
            <details key={f.q} className="faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>

        <LegalFooter />
      </main>
    </>
  );
}
