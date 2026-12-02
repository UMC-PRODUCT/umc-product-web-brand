import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { TanStackRouterVite } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import svgr from "vite-plugin-svgr"

const DEFAULT_DEV_API_PROXY_TARGET = "https://api-dev.university.neordinary.com"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const apiProxyTarget =
    env.VITE_DEV_API_PROXY_TARGET || DEFAULT_DEV_API_PROXY_TARGET

  return {
    plugins: [
      TanStackRouterVite({
        routesDirectory: "./src/pages",
        generatedRouteTree: "./src/routeTree.gen.ts",
        autoCodeSplitting: true,
      }),
      react(),
      svgr({ esbuildOptions: { jsx: "automatic" } }),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      // 인증 서버에 로컬 redirect URI로 http://localhost:5173만 등록되어 있다
      port: 5173,
      strictPort: true,
      proxy: {
        // 로컬 SSO 설정은 apiBaseUrl이 빈 문자열이라 브라우저가 같은 origin의
        // /api로 요청한다. 같은 origin이므로 CORS 설정이 필요 없다
        "/api": {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: apiProxyTarget.startsWith("https://"),
          configure: (proxy) => {
            // 서버 도메인으로 발급된 SSO 쿠키를 localhost에 저장하려고
            // Domain 속성을 지운다 (direct 로그인에 필요)
            proxy.on("proxyRes", (proxyRes) => {
              const raw = proxyRes.headers["set-cookie"]
              if (!raw) return
              proxyRes.headers["set-cookie"] = raw.map((cookie) =>
                cookie.replace(/;\s*Domain=[^;]*/gi, ""),
              )
            })
          },
        },
      },
    },
  }
})
