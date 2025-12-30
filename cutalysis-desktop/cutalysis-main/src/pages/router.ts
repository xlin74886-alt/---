import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const modules = import.meta.glob('../pages/**/index.vue')
const routes: RouteRecordRaw[] = [{ path: '/', redirect: '/home' }]
const routeMap = new Map<string, RouteRecordRaw>()
// during creating, be used to trace route whitch created

Object.entries(modules).forEach(([modulePath, component]) => {
    let currentPath = ''
    let parentRoutes = routes

    modulePath
        .replace('./', '')
        .replace('/index.vue', '')
        .toLowerCase()
        .split('/')
        .filter(segment => segment !== '')
        .forEach((segment, index, segments) => {
            const isLeaf = index === segments.length - 1
            currentPath += `/${segment}`
        
            let route = routeMap.get(currentPath)
        
            if (!route) {
                // if this is a new route, create object
                route = {
                    path: index === 0 ? `/${segment}` : segment,
                    component: isLeaf ? component : undefined,
                    children: []
                }
            
                // if this is not leaf, try to add in parent
                if (!isLeaf) {
                    const parentModulePath = `../views${currentPath}/index.vue`
                    if (modules[parentModulePath]) {
                        route.component = modules[parentModulePath]
                    }
                }
            
                // register route and
                routeMap.set(currentPath, route)
                parentRoutes.push(route)
            }
        
            if (isLeaf) {
                route.component = component
            }
        
            // update parentRoute
            parentRoutes = route.children || (route.children = [])
        })
})


const scrollTop = new Map<string, number>()
console.log(routes)
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior(to, from) {
        scrollTop.set(from.path, window.scrollY)
        if (scrollTop.has(to.path)) {
            return {
                top: scrollTop.get(to.path),
                behavior: 'instant'
            }
        }
        return { top: 0 }
    }
})

export default router