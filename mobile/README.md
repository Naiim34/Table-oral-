# Tables à l'oral — app iPhone

Même jeu que la version web, mais la reconnaissance vocale tourne sur le téléphone (Speech framework d'Apple via `expo-speech-recognition`), ce qui la rend beaucoup plus rapide.

- `App.js` : écrans et partie (1 minute chrono ou 10/20 questions).
- `quiz.js` : nombres dits en français, écho de la question, tirage des calculs.

Première mise sur TestFlight (une seule fois, sur un ordinateur) :

```
cd mobile
npm ci
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

Ensuite, l'action GitHub « App iPhone » refait le build et l'envoi (secret `EXPO_TOKEN` requis).
