const fetch = global.fetch || require("node-fetch");

(async () => {
  try {
    const loginRes = await fetch("http://localhost:5000/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "authtest2@example.com",
        password: "TestPass123",
      }),
    });
    const loginBody = await loginRes.json();
    console.log("LOGIN", loginRes.status, loginBody);

    if (!loginBody.token) {
      console.error("No token returned; cannot search.");
      return;
    }

    const searchRes = await fetch("http://localhost:5000/api/match-problem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: loginBody.token,
      },
      body: JSON.stringify({
        problemDescription:
          "Some strange tiny insects are eating away the leaves of our tomato plants in very dry weather, and standard pesticides aren't stopping them.",
      }),
    });
    const searchBody = await searchRes.json();
    console.log(
      "SEARCH",
      searchRes.status,
      JSON.stringify(searchBody, null, 2),
    );
  } catch (err) {
    console.error("ERROR", err);
  }
})();
