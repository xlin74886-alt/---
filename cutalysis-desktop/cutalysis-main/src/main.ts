import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './pages/router'
import './assets/css/tailwind.css'
import './assets/css/style.css'
import App from './App.vue'
const app = createApp(App)
const pinia = createPinia()
app .use(pinia)
    .use(router)
    .mount('#app')
