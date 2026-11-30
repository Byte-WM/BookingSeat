import { describe, expect, it } from "vitest";
import { signUpNewUser } from "./support";

describe("Customer sign-up", () => {
  it("gives every new sign-up the customer role", async () => {
    const { client, user } = await signUpNewUser();

    const { data, error } = await client.from("profiles").select("id, role").eq("id", user.id).single();

    expect(error).toBeNull();
    expect(data).toEqual({ id: user.id, role: "customer" });
  });

  it("lets a Customer read only their own profile", async () => {
    const alice = await signUpNewUser("alice");
    const bob = await signUpNewUser("bob");

    const { data } = await alice.client.from("profiles").select("id").eq("id", bob.user.id);

    expect(data).toEqual([]);
  });

  it("does not let a Customer make themselves an Admin", async () => {
    const { client, user } = await signUpNewUser();

    await client.from("profiles").update({ role: "admin" }).eq("id", user.id);
    const { data } = await client.from("profiles").select("role").eq("id", user.id).single();

    expect(data?.role).toBe("customer");
  });
});
