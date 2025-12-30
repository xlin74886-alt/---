<script setup lang="ts">
import { useBus } from './store/useBus';
import TopBar from './views/TopBar.vue'
import Loading from './views/Loading.vue'
import Message from './views/Message.vue'
import useProjectManager from './store/useCourseStore';
import { onMounted } from 'vue';

const bus = useBus()


function handleClick(){
    bus.emit('globalClick', 'cancelClick')
}

onMounted(async () => {
    bus.emit('showLoading', 'app', '加载中...')
    await useProjectManager().init()
    bus.emit('closeLoading', 'app')
})
</script>

<template>
    <div
        @contextmenu.prevent
        class="w-screen h-screen flex flex-col overflow-hidden
            bg-gradient-to-br from-[#1f2020] via-[#1a212b] to-[#1f1c3b]
        "
    >
        <TopBar/>
        <div class=" w-screen border-t-1 border-t-white/10"></div>
        <div class="overflow-hidden flex-1" @click="handleClick">
            <router-view></router-view>
        </div>
        <Loading lid="app"/>
        <Message/>
    </div>
</template>

<style scoped></style>
