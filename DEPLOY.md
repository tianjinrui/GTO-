# GitHub Pages 部署指南

## 配置步骤

### 1. 推送代码到 GitHub

```bash
git add .
git commit -m "Setup GitHub Pages deployment"
git push origin main
```

### 2. 在 GitHub 上配置

1. 打开你的 GitHub 仓库
2. 进入 **Settings** → **Secrets and variables** → **Actions**
3. 新增一个 Secret：
   - **Name**: `GEMINI_API_KEY`
   - **Value**: 你的 Gemini API 密钥

### 3. 启用 GitHub Pages

1. 在仓库 Settings 中
2. 找到 **Pages** 部分
3. 在 "Build and deployment" 下：
   - **Source**: 选择 "GitHub Actions"
   - 如果已经存在其他配置，确认已启用

### 4. 部署

- 工作流会在你推送代码到 `main` 分支时自动触发
- 你可以在 **Actions** 标签页监控部署进度
- 部署完成后，你的站点将在以下地址可用：

```
https://你的用户名.github.io/仓库名/
```

## 本地测试构建

```bash
npm run build
npm run preview
```

## 注意事项

- 确保 `.env.local` 文件在 `.gitignore` 中，不要提交到 GitHub
- GEMINI_API_KEY 已配置为通过 GitHub Secrets 传入
- `vite.config.ts` 已配置为使用正确的基准路径
