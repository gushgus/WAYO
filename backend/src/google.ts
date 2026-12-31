import { OAuth2Client } from "google-auth-library";

export type GoogleUser = { sub: string; email: string; name: string };
/** 구글이 준 로그인 증표를 확인한다. 가짜이거나 만료됐으면 null. */
export type VerifyGoogle = (credential: string) => Promise<GoogleUser | null>;

export function googleVerifier(clientId: string): VerifyGoogle {
  const client = new OAuth2Client();
  return async credential => {
    // 구글 공개키를 못 받아온 것은 사용자의 잘못이 아니므로 아래 catch 밖에서 500 으로 드러낸다.
    await client.getFederatedSignonCertsAsync();
    try {
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      const p = ticket.getPayload();
      if (!p) return null;
      return { sub: p.sub, email: p.email ?? "", name: (p.given_name || p.name || "").trim().slice(0, 50) };
    } catch {
      return null;
    }
  };
}
