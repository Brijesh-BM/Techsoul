/** What to tell someone when GitHub sign-in can't finish. Keys are GithubError codes. Pure module. */
export const GITHUB_MESSAGES: Record<string, string> = {
  failed: "GitHub sign-in didn't finish. Please try again.",
  taken: "That GitHub account is already connected to another Techsoul account.",
  "no-email": "Your GitHub account has no verified primary email. Add one on GitHub, or sign up with an email and password.",
  "password-first":
    "An account with that email already exists. Log in with your password (or use “Forgot password?”), verify your email, then connect GitHub in Settings.",
  "verify-first": "Verify your email first, then connect GitHub.",
  unavailable: "This account is not active. Contact support if you think this is a mistake.",
};

export const GITHUB_STATE_COOKIE = "ts_github_state";
export const GITHUB_SIGNUP_COOKIE = "ts_github_signup";
