const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`환경 변수 ${name} 값이 없어요. .env.example 을 보고 .env 를 채워 주세요`);
  return value;
};

export function readConfig() {
  const jwtSecret = need("JWT_SECRET");
  if (jwtSecret.length < 32) throw new Error("JWT_SECRET 은 32자 이상이어야 해요");
  const dbHost = need("DB_HOST");
  return {
    port: Number(process.env.PORT ?? 8787),
    production: process.env.NODE_ENV === "production",
    trustProxy: Number(process.env.TRUST_PROXY ?? 0),
    googleClientId: need("GOOGLE_CLIENT_ID"),
    jwtSecret,
    db: {
      host: dbHost,
      port: Number(process.env.DB_PORT ?? 3306),
      user: need("DB_USER"),
      password: process.env.DB_PASSWORD ?? "",
      database: need("DB_NAME"),
      // MySQL 8 의 비밀번호 계정은 암호화 연결이나 서버 공개키가 필요하다. 같은 컴퓨터나 Railway 내부망일 때만 공개키를 바로 받는다.
      allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "::1"].includes(dbHost) || dbHost.endsWith(".railway.internal"),
    },
  };
}
