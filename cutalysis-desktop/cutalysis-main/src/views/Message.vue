<script setup lang="ts">
import { useBus } from '@/store/useBus';
import { ref, onUnmounted } from 'vue';

interface MessageOptions {
    type?: 'success' | 'error' | 'warning'
    content: string
    duration?: number
}

const messages = ref<(MessageOptions & { id: number })[]>([])
let messageId = 0

const bus = useBus()

const showMessage = (content: string, type?: 'success' | 'error' | 'warning') => {
    const id = messageId++
    messages.value.push({
        type: type || 'success',
        content: content,
        id
    })

    // 自动关闭
    setTimeout(() => {
        removeMessage(id)
    }, content.length * 800)
}

const removeMessage = (id: number) => {
    const index = messages.value.findIndex(msg => msg.id === id)
    if (index !== -1) {
        messages.value.splice(index, 1)
    }
}

// 监听事件
const unmount = bus.on('message', showMessage)

// 组件卸载时移除事件监听
onUnmounted(() => {
    bus.off('message', unmount)
})
</script>

<template>
    <div class="fixed left-0 bottom-8 z-[100] flex flex-col gap-2 p-4 pointer-events-none">
        <TransitionGroup name="message">
            <div v-for="msg in messages" :key="msg.id"
                class="message-item pointer-events-auto flex items-center gap-2 py-2 px-4 rounded-md text-white shadow-lg"
                :class="{
                    'bg-green-600': msg.type === 'success',
                    'bg-red-500': msg.type === 'error',
                    'bg-yellow-500': msg.type === 'warning'
                }"
            >
                <!-- 图标 -->
                <div class="w-5 h-5">
                    <svg v-if="msg.type === 'success'" viewBox="0 0 24 24" class="w-full h-full">
                        <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                    <svg v-if="msg.type === 'error'" viewBox="0 0 24 24" class="w-full h-full">
                        <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/>
                    </svg>
                    <svg v-if="msg.type === 'warning'" viewBox="0 0 24 24" class="w-full h-full">
                        <path fill="currentColor" d="M12 5.99L19.53 19H4.47L12 5.99M12 2L1 21h22L12 2zm1 14h-2v2h2v-2zm0-6h-2v4h2v-4z"/>
                    </svg>
                </div>
                <!-- 文本 -->
                <span>{{ msg.content }}</span>
            </div>
        </TransitionGroup>
    </div>
</template>

<style scoped>
.message-enter-active,
.message-leave-active {
    transition: all 0.3s ease;
}

.message-enter-from {
    opacity: 0;
    transform: translateX(-100%);
}

.message-leave-to {
    opacity: 0;
    transform: translateX(-100%);
}

.message-move {
    transition: transform 0.3s ease;
}
</style>
