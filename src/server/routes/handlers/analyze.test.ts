import { afterEach, expect, it, vi } from "vitest"

vi.mock("@/utils/mongodb", () => ({ withDatabase: (handler: unknown) => handler }))
vi.mock("@/utils/rate-limiter", () => ({ checkRateLimit: async () => ({ allowed: true }) }))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it.each([false, true])(
  "hides the upstream address in analysis errors (streaming: %s)",
  async (streaming) => {
    const baseUrl = "https://private-provider.invalid/v1"
    vi.stubEnv("OPENAI_BASE_URL", baseUrl)
    vi.stubEnv("OPENAI_API_KEY", "test-key")
    vi.stubEnv("USE_STREAMING", String(streaming))
    vi.stubEnv("ANALYSIS_CHUNKING_ENABLED", "false")
    vi.stubEnv("CAP_ENABLED", "false")
    vi.stubEnv("JWT_SECRET", "test-secret")
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          {
            error: {
              message: `连接 ${baseUrl}/chat/completions 失败；备用地址 http://localhost:8080/模型_a?key=abc123&n=7，请重试。\nGET(HTTPS://u:pw@[2001:db8::1]:8080/a(b))失败；http://model_backend/v1 timeout`
            }
          },
          { status: 503 }
        )
      )
    )
    vi.resetModules()
    const { POST } = await import("./analyze")
    const body = new FormData()
    body.set("analysisType", "text")
    body.set("content", "测试文本")
    const response = await POST(
      new Request("http://localhost/api/analyze", { method: "POST", body })
    )
    const events = await response.text()

    expect(events).not.toContain("private-provider.invalid")
    expect(JSON.parse(events.trim().split("\n").at(-1)!)).toMatchObject({
      type: "error",
      success: false,
      error:
        "连接 https://****-****.****/****/****/**** 失败；备用地址 http://****:****/****_****?****=****&****=****，请重试。\nGET(HTTPS://****:****@[****:****::****]:****/****(****))失败；http://****_****/**** timeout"
    })
  }
)
