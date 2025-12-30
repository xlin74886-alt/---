<script setup lang="ts">
import { getCurrentWindow } from '@tauri-apps/api/window';
import { computed, ref, watch } from 'vue';
import { useBus } from '@/store/useBus';
import { useRouter, useRoute } from 'vue-router';
import useProjectManager from '@/store/useCourseStore';
import add from '@/assets/icons/add.png'
import useUserStore from '@/store/useUserStore';
import { getUserInfo } from '@/service/userService';

const imageModules = import.meta.glob(`@/assets/icons/topbar/*.png`, { 
    eager: true,
    import: 'default' 
})
    
const pngs = Object
        .entries(imageModules as Record<string, string>)
        .reduce((acc, [path, module]) => {
            const name = path.split('/').pop()!.replace('.png', '')
            acc[name] = module
            return acc
        }, {} as Record<string, string>)
// console.log(pngs)

const appWindow = getCurrentWindow()

const pinIcon = ref(pngs.pin)
const maximizeIcon = ref(pngs.maximize)

function toggleMaximize() {
    appWindow.toggleMaximize().then(() => {
        appWindow.isMaximized().then(v => {
            maximizeIcon.value = v? pngs.restore : pngs.maximize
        })
    })
}

const isPin = ref(false)
function togglePin() {
    isPin.value = !isPin.value
    pinIcon.value = isPin.value ? pngs.pined : pngs.pin
    appWindow.setAlwaysOnTop(isPin.value)
}

const projectManager = useProjectManager()
const recents = computed(() => projectManager.recentCourses.map(course => ({
    id: course.id,
    name: course.name,
    date: course.time.split(' ')[0],
    thumbnail: course.thumbnail
})))

const navs = {
    '主界面': 'home',
    '设置': 'settings',
}
const router = useRouter()
const route = useRoute()
const navIndex = ref('home')
const workName = ref('工作台')
const isWorkActive = computed(() => navIndex.value === 'work')
const isWorkOpen = ref(false)
const bus = useBus()
const userStore = useUserStore()

if (localStorage.getItem('token')) {
    getUserInfo().then(res => {
        userStore.login(res.data)
    })
}

// 监听路由变化
watch(() => route.path, async (newPath) => {
    navIndex.value = newPath.split('/')[1]
    // 如果有当前课程ID，确保它被正确加载
    if (navIndex.value === 'work' && projectManager.currentCourseId) {
        const course = await projectManager.openCourse(projectManager.currentCourseId)
        if (course) {
            workName.value = course.name
        }
    }
}, { immediate: true })

bus.on('globalClick', (id) => {
    if (id !== 'openWorks') {
        isWorkOpen.value = false
    }
})

watch(() => projectManager.currentCourseId, async (newId) => {
// 更新workName的计算逻辑
    if (newId) {
        const course = await projectManager.openCourse(newId)
        if (course) {
            workName.value = course.name
        }
    } else {
        workName.value = '工作台'
    }
}, { immediate: true })

// 监听课程名称变更事件
bus.on('courseNameChanged', (courseId, newName) => {
    // 如果更新的是当前课程，则更新顶部栏中的名称
    if (courseId === projectManager.currentCourseId) {
        workName.value = newName
    }
})

function toNav(nav: string){
    if (!localStorage.getItem('token') && nav === 'settings') {
        bus.emit('message', '请先登录', 'warning')
        return
    }
    navIndex.value = nav
    router.replace('/' + nav)
    workName.value = '工作台'
}

async function openWork(courseId: string) {
    isWorkOpen.value = false // 先关闭下拉菜单
    const course = await projectManager.openCourse(courseId)
    if (course) {
        navIndex.value = 'work'
        workName.value = course.name
        router.replace('/work')
    }
}

async function createNewCourse() {
    isWorkOpen.value = false // 先关闭下拉菜单
    const course = await projectManager.createCourse()
    if (course) {
        navIndex.value = 'work'
        router.replace('/work')
        workName.value = course.name
    }
}

</script>

<template>
    <div class="max-w-full flex items-center pl-4 py-1 gap-2 select-none bg-gray-9500" data-tauri-drag-region>
        <img src="../assets/logo.png" class="size-5.5" draggable="false">
        <template v-for="v, k in navs">
            <t-nav-item :text="k" :pre="pngs[v]" :active="navIndex === v" @click="toNav(v)"/>
            <!-- <div class=" border-r-[1px] border-r-gray-700 h-4"></div> -->
        </template>
        <div class="h-6 relative rounded-md min-w-4
            cursor-pointer pointer-events-auto group/text-btn"
            :class="[isWorkActive ? '!bg-white/10' : '']"
            @click="isWorkOpen = !isWorkOpen"
        >
            <t-ripple class="rounded-md">    
                <div class="bg-transparent absolute z-10 w-full h-full rounded-b-md
                    group-hover/text-btn:!bg-white/10 transition-colors duration-300"
                    :class="[isWorkActive ? '!bg-white/10' : '']"></div>
            </t-ripple>

            <div class="relative z-20 select-none px-4 h-full
                gap-1 flex items-center
                text-nowrap text-gray-300 text-[0.85rem]"
                :class="[isWorkActive ? 'font-semibold' : '']"
            >
                <img :src="pngs.work" class="w-4.5" draggable="false" />
                <p class="flex-1 truncate">{{ workName }}</p>
                <img :src="pngs.chevron" class="w-3" draggable="false" 
                    :class="[isWorkOpen ? 'rotate-180' :'']"/>
            </div>

            <div v-show="isWorkOpen" class="absolute top-7 left-0 z-70 bg-gray-800 shadow-xl rounded-md p-1 text-[0.85rem]
                flex flex-col min-w-[calc(max(100%,15rem))] border border-white/10">
                <div class="px-3 py-1 rounded-sm text-gray-400">打开最近的课程</div>

                <div class="px-3 py-2 rounded-sm hover:bg-white/10 flex gap-2"
                    @click.stop="openWork(v.id)" v-for="v in recents" :key="v.id">
                    <img :src="v.thumbnail" class="w-10 h-10 object-cover">
                    <div class="flex flex-col justify-between w-full overflow-hidden">
                        <p class="truncate">{{ v.name }}</p>
                        <span class="text-gray-400">{{ v.date }}</span>
                    </div>
                    </div>
                <div class="mx-2 my-2 border-b-1 border-white/10"></div>
                <t-button text="新建课程" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))"
                    :pre="add"
                    @click="createNewCourse"
                ></t-button>

            </div>
        </div>

        <div class="flex shrink-0 -mt-1 -mb-1 ml-auto h-8 self-start">
            <div class="transition-colors duration-200 bg-transparent hover:bg-white/10
                w-11 flex justify-center items-center" @click="togglePin">
                <img :src="pinIcon" class="size-4" draggable="false">
            </div>
            <div class="transition-colors duration-200 bg-transparent hover:bg-white/10
                w-11 flex justify-center items-center" @click="appWindow.minimize">
                <img :src="pngs.minimize" class="size-4" draggable="false">
            </div>
            <div class="transition-colors duration-200 bg-transparent hover:bg-white/10
                w-11 flex justify-center items-center" @click="toggleMaximize">
                <img :src="maximizeIcon" class="size-4" draggable="false">
            </div>
            <div class="transition-colors duration-200 bg-transparent hover:bg-[#e81123]
                w-11 flex justify-center items-center" @click="appWindow.close">
                <img :src="pngs.dismiss" class="size-4" draggable="false">
            </div>
        </div>
    </div>
</template>

<style scoped></style>
