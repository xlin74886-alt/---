<template>
    <div class="px-2 py-1 bg-gray-700 flex items-center gap-2 rounded-md text-sm">
        <img v-if="pre" :src="pre"
            class="w-5 h-5"
            :class="preCss"
            @click="emit('preClick')">
        <input v-model="modelValue" :type="type" 
            class="w-40 h-5 bg-transparent outline-none text-white"
            :placeholder="placeholder"
            :class="css"
            @blur="emit('blur', $event)"
            @keydown.enter="emit('enter', $event)"
        >
        <img v-if="suf" :src="suf" 
            class="w-5 h-5 cursor-pointer transition-opacity duration-200"
            :class="sufCss"
            @click="emit('sufClick')">
    </div>
</template>

<script setup lang="ts">

const modelValue = defineModel<string>({ required: true })

withDefaults(defineProps<{
    placeholder?: string
    type?: 'text' | 'password' | 'number' | 'email' | 'tel' | 'url' | 'search' | 'color' | 'date' | 'time' | 'datetime-local' | 'month' | 'week'
    css?: string
    pre?: string
    preCss?: string
    suf?: string
    sufCss?: string
}>(), {
    type: 'text'
})

const emit = defineEmits<{
    preClick: []
    sufClick: []
    blur: [e: Event]
    enter: [e: Event]
}>()
</script>