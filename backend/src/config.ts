const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`환경 변수 ${name} 값이 없어요. .env.example 을 보고 .env 를 채워 주세요`);
  return value;
};

export function readConfig() {
  const jwtSecret = need("JWT_SECRET");
  if (jwtSecret.length < 32) throw new Error("JWT_SECRET 은 32자 이상이어야 해요");
  return {
    port: Number(process.env.PORT ?? 8787),
    production: process.env.NODE_ENV === "production",
    trustProxy: Number(process.env.TRUST_PROXY ?? 0),
    googleClientId: need("GOOGLE_CLIENT_ID"),
    jwtSecret,
    db: {
      host: need("DB_HOST"),
      port: Number(process.env.DB_PORT ?? 3306),
      user: need("DB_USER"),
      password: process.env.DB_PASSWORD ?? "",
      database: need("DB_NAME"),
    },
  };
}
