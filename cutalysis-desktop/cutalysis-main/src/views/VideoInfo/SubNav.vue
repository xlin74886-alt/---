<template>
    <div class="flex items-center w-full gap-2 h-10 bg-gray-900 z-20 p-2 shadow-md shadow-gray-950 sticky top-0
        overflow-x-auto overflow-y-hidden">
        <t-nav-item v-for="v, k in tabList" :active="modelValue === k" :text="v.name"
            @click="onClick(k, v.path)" />
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
    tabList: {
        name: string
        path: string
    }[]
}>()

const emit = defineEmits<{
    click: [number, string]
}>()

const modelValue = defineModel<number>({ required: true })

function onClick(k: number, path: string) {
    modelValue.value = k
    emit('click', k, path)
}
</script>

<style>
::-webkit-scrollbar {
    height: 4px;
}

</style>

