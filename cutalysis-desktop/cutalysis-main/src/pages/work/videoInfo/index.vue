<script setup lang="ts">
import { useRouter, useRoute } from "vue-router"
import { nextTick, onMounted, reactive, ref, useTemplateRef, watch } from "vue"
import close from '@/assets/icons/topbar/dismiss.png'
import chevron from '@/assets/icons/topbar/chevron.png'
import Loading from '@/views/Loading.vue'

const router = useRouter()
const route = useRoute()
const title = useTemplateRef<HTMLDivElement>('title')

const tabState = reactive({
    isTabsCollapsed: true,
    isTabsSelectorOpen: false,
})

const { videoName } = route.query
const tabList = [{
    name: '详情',
    path: 'content'
}, {
    name: '字幕列表',
    path: 'subtitle'
}, {
    name: '知识整理',
    path: 'knowledge'
}]
const tabIndex = ref(0)

let observer: ResizeObserver

onMounted(() => {
    observer = new ResizeObserver((entries) => {
        const entry = entries[0]
        const width = entry.contentRect.width
        tabState.isTabsCollapsed = width < 400
        tabState.isTabsSelectorOpen = false
    })
    observer.observe(title.value!)
    
    if (route.path === '/work/videoinfo') {
        chooseTab(0)
    } else {
        const path = route.path.split('/')[3]
        const index = tabList.findIndex(v => v.path === path)
        if (index < 0) return
        tabIndex.value = index
    }
})

function chooseTab(index: number) { 
    tabIndex.value = index
    router.push({
        path: `/work/videoinfo/${tabList[index].path}`,
        query: route.query
    })
    tabState.isTabsSelectorOpen = false
}

</script>


<template>
    <transition name="slide" appear>
        <div 
            class="absolute inset-0 -left-[1px] bg-gray-900 flex flex-col border-l border-white/10 shrink-0 overflow-hidden
            z-30"
        >
            <!-- title -->
            <div ref="title" class="flex items-center shrink-0 bg-gray-950 h-9 pl-1 gap-2 relative">
                <t-icon-btn :icon="close"
                    css="w-5 h-5" bgCss="w-7 h-7" @click="router.replace({
                        path: '/work',
                        query: route.query
                    })" />
                <div class="h-full flex items-center cursor-pointer text-sm
                    border-transparent text-gray-400 truncate"
                >{{ videoName }}</div>

                <!-- tab -->
                <div class="flex gap-1 py-1 px-2 ml-auto shrink-0">
                    <template v-if="tabState.isTabsCollapsed">
                        <t-nav-item 
                            :text="tabList[tabIndex].name"
                            active
                            :suf="chevron"
                            @click="tabState.isTabsSelectorOpen = !tabState.isTabsSelectorOpen"
                        />
                        <div v-show="tabState.isTabsSelectorOpen"
                            class="absolute left-0 right-0 top-full flex flex-col bg-gray-950
                            gap-1 p-2 border-b-4 border-black z-[110]">
                            <t-nav-item 
                                v-for="v, k in tabList"
                                :key="k"
                                :text="v.name"
                                :active="tabIndex === k"
                                css="justify-start"
                                @click="chooseTab(k)"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <t-tab :tabList="tabList" v-model="tabIndex" @change="chooseTab"></t-tab>
                    </template>
                </div>
            </div>

            <div class="relative w-full flex-1 shrink-0 flex flex-col overflow-hidden">
                <router-view />
                <Loading lid="videoInfo" />
            </div>
        </div>
    </transition>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
    transition: transform 0.3s ease;
}

.slide-enter-from {
    transform: translateX(100%);
}

.slide-leave-to {
    transform: translateX(100%);
}
@keyframes pulse {
    0%, 100% {
        opacity: 1;
        transform: scale(1);
    }
    50% {
        opacity: 0.5;
        transform: scale(1.2);
    }
}
</style>
