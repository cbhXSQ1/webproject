# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: checkout.spec.ts >> AC-7: 核心用户路径 — 注册→登录→发布→浏览→购买
- Location: e2e\checkout.spec.ts:5:5

# Error details

```
Error: page.waitForURL: Target page, context or browser has been closed
=========================== logs ===========================
waiting for navigation to "/" until "load"
============================================================
```

```
Error: browserContext.close: Target page, context or browser has been closed
```