import Link from 'next/link'
import ProfileMenu from './ProfileMenu'
import { Suspense } from 'react'

const BlogNavbar = () => {
    return (
        <nav className='border-b bg-background sticky top-0 z-50 w-full'>
            <div className='container mx-auto h-14 flex items-center justify-between'>
                <div className='flex items-center gap-6'>
                    <Link
                        href="/blogs"
                        className='text-xl font-bold text-primary hover:text-primary/90 transition-colors'
                    >
                        Simple Blogs
                    </Link>
                </div>

                <div className='flex items-center gap-6'>
                    {navLinks.map((link) => (
                        <Link
                            key={link.path}
                            href={link.path}
                            className='text-sm font-medium text-muted-foreground hover:text-primary transition-colors'
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
                <Suspense fallback={<div>Loading...</div>}>
                    <ProfileMenu />
                </Suspense>
            </div>
        </nav>
    )
}

export default BlogNavbar

const navLinks = [
    { label: "Home", path: "/" },
    { label: "Blogs", path: "/blogs" },
]