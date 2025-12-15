import React from 'react'
import BlogNavbar from './blog-components/BlogNavbar';

const BlogsLayout = ({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) => {
    return (
        <div className='max-w-5xl mx-auto px-4'>
            <BlogNavbar />
            {children}
        </div>
    )
}

export default BlogsLayout