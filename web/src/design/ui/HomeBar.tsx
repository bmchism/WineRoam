import { useLocation } from "react-router-dom";
import { SPIRIT } from "../../lib/spirit";

export const HUB_URL = "https://spirits.roamthrough.com/";

// Sits above every page in every spirit app: the way back to the spirit picker.
export default function HomeBar() {
  const { pathname } = useLocation();
  // A guest's place in a live tasting is not saved, so check before leaving.
  const confirmLeave = (e: React.MouseEvent) => {
    if (pathname.startsWith("/join/") && !window.confirm("Leave this tasting?")) e.preventDefault();
  };
  return (
    <nav className="homebar" aria-label="All spirits">
      <div className="homebar-in">
        <a className="homebar-link" href={HUB_URL} onClick={confirmLeave}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 11 12 4l9 7" />
            <path d="M5.5 10v10h13V10" />
          </svg>
          Home
        </a>
        <span className="homebar-here">{SPIRIT.name}</span>
      </div>
    </nav>
  );
}
