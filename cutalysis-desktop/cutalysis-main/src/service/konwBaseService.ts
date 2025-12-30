export function postAiSearch(query: string, uuid: string, rewriteQuery: boolean = true) {
    const token = localStorage.getItem('token')
    return fetch('http://10.18.156.50:5000/knowledge_base/aisearch', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': token || ''
        },
        body: JSON.stringify({
            query,
            uuid,
            rewrite_query: rewriteQuery
        })
    })
}
