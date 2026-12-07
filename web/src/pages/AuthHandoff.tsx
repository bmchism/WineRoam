import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function AuthHandoff() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const token = params.get("token");

  useEffect(() => {
    const handleHandoff = async () => {
      if (token) {
        try {
          const tokenPayload = JSON.parse(atob(token.split(".")[1]));
          localStorage.setItem(`CognitoIdentityServiceProvider.${tokenPayload.aud}.idToken`, token);
          await refresh();
          nav("/home", { replace: true });
        } catch (error) {
          console.error("Token handoff failed:", error);
          nav("/", { replace: true });
        }
      } else {
        nav("/", { replace: true });
      }
    };
    handleHandoff();
  }, [nav, token, refresh]);

  return <div className="screen" />;
}
