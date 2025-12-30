<script lang="ts" setup>
import SubNav from '@/views/VideoInfo/SubNav.vue'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

const tabList = [{
    name: '内容总结',
    path: 'summary'
}, {
    name: '章节大纲',
    path: 'syllabus'
}]
const tabIndex = ref(0)
function onTabClick(index: number) {
    router.push({
        path: '/work/videoinfo/content/' + tabList[index].path,
        query: route.query
    })
}

onMounted(() => {
    if (route.path === '/work/videoinfo/content') {
        onTabClick(0)
    } else {
        const path = route.path.split('/')[4]
        const index = tabList.findIndex(v => v.path === path)
        if (index < 0) return
        tabIndex.value = index
    }
})
</script>

<template>
    <div class="relative w-full h-full flex flex-col items-center overflow-x-auto
    ">
        <SubNav :tabList="tabList" v-model="tabIndex" @click="onTabClick" />
        <router-view />
    </div>
</template>