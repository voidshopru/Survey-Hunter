# API integrations — Survey Hunter 0.4

## Current verified findings

### Toluna Integrated Panel
- Official docs: https://docs.integratedpanel.toluna.com/general/integrationofferings.html
- Its Dashboard API can return survey opportunities and invite URLs; External Sample API can expose quota information.
- This is a partner integration, not a public self-service API key. Toluna requires a partner relationship and member management. Therefore this provider is listed as `access_required`, not `connected`.

### Prolific
- Official API page: https://www.prolific.com/api
- The API is for researchers to create/manage studies, submissions, participant groups and bonuses. It is not an API for a respondent app to discover paid surveys, so it is deliberately not wired as a survey source.

## Why no live source is enabled

No approved partner credentials or integration agreement were supplied. The app must not pretend that a provider is connected or invent survey listings. Once an eligible provider has formally approved access and issued credentials, implement its exact documented authentication and endpoints in a dedicated adapter. Keep secrets server-side in environment variables; never place them in `index.html` or `script.js`.

## Local run

```bash
pip install -r requirements.txt
uvicorn server:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`.
