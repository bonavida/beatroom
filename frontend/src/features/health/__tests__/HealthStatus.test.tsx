import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { HealthStatus } from "@/features/health/HealthStatus";

const renderWithResponse = (respond: () => Promise<Response>) => {
  vi.stubGlobal("fetch", vi.fn(respond));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <HealthStatus />
    </QueryClientProvider>,
  );
};

test("shows that everything is running", async () => {
  renderWithResponse(async () => Response.json({ status: "ok", database: "up" }));

  expect(await screen.findByText("API and database are running")).toBeInTheDocument();
});

test("shows that the database is down when the API answers 503", async () => {
  renderWithResponse(async () =>
    Response.json({ status: "degraded", database: "down" }, { status: 503 }),
  );

  expect(
    await screen.findByText("The API is running, but the database is down"),
  ).toBeInTheDocument();
});

test("shows that the API is unreachable when the request fails", async () => {
  renderWithResponse(async () => {
    throw new TypeError("Failed to fetch");
  });

  expect(await screen.findByText("The API is unreachable")).toBeInTheDocument();
});

test("shows that the API is unreachable when the proxy fails", async () => {
  renderWithResponse(async () => new Response("", { status: 500 }));

  expect(await screen.findByText("The API is unreachable")).toBeInTheDocument();
});
