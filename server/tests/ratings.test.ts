import request from "supertest";
import app from "../index";

describe("Ratings", () => {
  const uniq = Date.now();
  let token: string;
  let blogId: string;

  beforeAll(async () => {
    const u = await request(app)
      .post("/api/auth/register")
      .send({
        username: `ruser${uniq}`,
        email: `ruser${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Rater",
      })
      .expect(201);

    token = u.body.token;

    const b = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blog for ratings",
        content: "Text",
        excerpt: "Ex",
        published: true,
      })
      .expect(201);

    blogId = b.body.id;
  });

  test("rate blog 1-5 and update rating", async () => {
    const r1 = await request(app)
      .post(`/api/blogs/${blogId}/rate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ratingValue: 4 })
      .expect(200);

    expect(r1.body).toHaveProperty("ratingValue");
    expect(typeof r1.body.ratingValue).toBe("number");

    const r2 = await request(app)
      .post(`/api/blogs/${blogId}/rate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ratingValue: 5 })
      .expect(200);

    expect(r2.body.ratingValue).toBe(5);
  });

  test("reject invalid rating values", async () => {
    await request(app)
      .post(`/api/blogs/${blogId}/rate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ratingValue: 0 })
      .expect(400);

    await request(app)
      .post(`/api/blogs/${blogId}/rate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ratingValue: 6 })
      .expect(400);
  });
});
