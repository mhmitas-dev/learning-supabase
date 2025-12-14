import { createClient } from '@/lib/supabase/server'
import React from 'react'

const TestPage = async () => {
    const supabase = await createClient()

    const { data: notes, error } = await supabase.from('practice_notes').select("*")

    return (
        <div>
            {error && <p><b>Something went wrong,</b> <br />{error.message}</p>}
            <h1>Notes:</h1>
            <pre>{JSON.stringify(notes, null, 2)}</pre>
        </div>
    )
}

export default TestPage