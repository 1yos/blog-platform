import request from "supertest";
import app from "../index";

describe("Auth endpoints (smoke)", () => {
  const unique = Date.now();
  const payload = {
    username: `testuser${unique}`,
    email: `test${unique}@example.com`,
    password: "P@ssw0rd!",
    name: "Test User",
  };

  test("register should return 201 and a token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send(payload)
      .expect(201);

    expect(res.body).toHaveProperty("token");
    expect(res.body).toHaveProperty("user");
    expect(res.body.user.username).toBe(payload.username);
  });

  test("me should require auth and return 200 after login", async () => {
    // register another user
    const reg = await request(app)
      .post("/api/auth/register")
      .send({
        username: `u${unique}b`,
        email: `e${unique}@example.com`,
        password: "P@ssw0rd!",
        name: "Me",
      });
    const token = reg.body.token;

    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(me.body).toHaveProperty("id");
    expect(me.body).toHaveProperty("username");
  });
});
