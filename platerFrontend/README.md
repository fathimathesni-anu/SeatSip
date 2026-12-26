# SeatSip frontend

## GitHub Pages deployment

The frontend is deployed to GitHub Pages by `.github/workflows/deploy-pages.yml` when changes are pushed to `main`. The app is hosted at `https://fathimathesni-anu.github.io/SeatSip/`.

For QR verification, menu loading, and ordering to work for visitors, configure the repository Actions variable `VITE_API_BASE_URL` with the public backend API URL, including `/api` (for example, `https://api.example.com/api`). The frontend cannot reach a backend running on `localhost` from a visitor's device.

The deployment workflow can also be run manually from the Actions tab.

## Local development

```sh
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in a local `.env` file to use a backend other than `http://localhost:5000/api`.
