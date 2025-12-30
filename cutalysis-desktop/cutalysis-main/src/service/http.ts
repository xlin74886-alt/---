import axios, { type InternalAxiosRequestConfig } from 'axios'

export const baseURL = 'https://www.troissaw.top'
// export const baseURL = 'http://10.18.156.50:5000'
// export const baseURL = 'http://127.0.0.1:5000'
// Y5K7w_Y22YRid_2u4mTLWMQCJhipclPay_ahTHOO
export const baseWebDav = 'https://pub-b0d559b068a242cd8877a09aa050e9bf.r2.dev/'

const http = axios.create({
    baseURL: baseURL
})  

const httpStream = axios.create({
    baseURL: baseURL,
    responseType: 'stream'
})

function requestConfig(config: InternalAxiosRequestConfig) {
    const token = localStorage.getItem('token')
    if (token) {
        config.headers.set('Authorization', token)
    }
    return config
}

http.interceptors.request.use(requestConfig)
httpStream.interceptors.request.use(requestConfig)

http.interceptors.response.use(response => {
    if (response.status === 200) {
        return response.data
    }
    return Promise.reject(response.data)
})
export { http, httpStream }
