<template>
    <div class="flex shrink-0 h-9 px-4 gap-6">
        <div v-for="v, k in tabList" class="h-full flex items-center cursor-pointer text-sm border-b
            border-transparent text-gray-400 hover:text-white"
            :class="modelValue === k ? 'border-white text-white' : ''"
            @click="onClick(k, v.path)"
        >{{v.name}}</div>

        <slot></slot>
    </div>
</template>

<script setup lang="ts">

defineProps<{
    tabList: {
        name: string,
        path: string
    }[]
}>()

const emit = defineEmits<{
    (e: 'change', k: number, path: string): void
    (e: 'beforeClick', k: number, path: string): boolean
}>()

const modelValue = defineModel<number>({ required: true })

function onClick(k: number, path: string) {
    if (!emit('beforeClick', k, path))
        return
    modelValue.value = k
    emit('change', k, path)
}

</script>
