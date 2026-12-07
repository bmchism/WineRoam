import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAuthSession } from "aws-amplify/auth";

export default function AuthCallback() {
  const nav = useNavigate();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 500));
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();

        const referrer = document.referrer || "";
        const referrerMatch = referrer.match(/https:\/\/(\w+)\.roamthrough\.com/);
        const requestingApp = referrerMatch ? referrerMatch[1] : null;

        if (requestingApp && requestingApp !== "tequila" && token) {
          window.location.href = `https://${requestingApp}.roamthrough.com/auth-handoff?token=${encodeURIComponent(token)}`;
        } else if (token) {
          nav("/home", { replace: true });
        } else {
          nav("/", { replace: true });
        }
      } catch (error) {
        console.error("Auth callback failed:", error);
        nav("/", { replace: true });
      }
    };
    handleOAuthCallback();
  }, [nav]);

  return <div className="screen" />;
}
