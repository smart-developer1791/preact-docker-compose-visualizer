<div align="center">

# ✦ Preact Docker Compose Visualizer

**A desktop-first Compose topology mapper for services, dependencies, networks, and volumes.**

![Preact](https://img.shields.io/badge/Preact-10-673ab8?style=for-the-badge&logo=preact&logoColor=ffffff)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?style=for-the-badge&logo=typescript&logoColor=ffffff)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=ffffff)
![YAML](https://img.shields.io/badge/YAML-parser-cb171e?style=for-the-badge&logo=yaml&logoColor=ffffff)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=ffffff)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

</div>

---

## ✨ Highlights

- **Compose YAML Parsing:** Uses `yaml` to parse editable Docker Compose documents.
- **Service Graph:** Draws service dependency edges from `depends_on`.
- **Graph Scope:** Focuses the topology on all services, dependencies, or dependents.
- **Dynamic Layout & Diagnostics:** Places arbitrary services in a graph and flags missing dependency targets.
- **Service Inspector:** Shows image/build, ports, networks, volumes, and dependencies.
- **Resource Inventory:** Summarizes declared networks and volumes.
- **Desktop-First Visualizer:** Built for topology inspection, with stacked mobile panels and scrollable editor.

## 🧱 Project Structure

```text
src/
|-- main.tsx
|-- app.tsx           # Compose parser, graph, service cards, inspector panels
`-- index.css
```

## 🛠️ Tech Stack

- Preact 10 with Vite 8
- TypeScript 6
- Tailwind CSS 4
- `lucide-preact`
- `yaml`

## 📦 Included Sample Data

- `public/sample-compose.yaml` includes a multi-service Compose stack with dependencies, networks, and a volume.
- Use the in-app **Load sample** action to redraw the topology from that YAML file.

## 🚀 Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## 🔌 Extension Notes & Nuances

- The graph uses a deterministic layout for the bundled sample; replace it with a force or DAG layout for arbitrary large stacks.
- This is desktop-first because graph, YAML editor, and inspector are most useful side by side.
- Add Docker Compose schema validation if using the tool for production review.

## 🧪 Build & Checks

```bash
npm run build
npm run preview
```

## 🌐 Vercel Deployment

The repository includes a Vite-ready `vercel.json` with SPA rewrites.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

## 📄 License

MIT License. See [LICENSE](./LICENSE).
