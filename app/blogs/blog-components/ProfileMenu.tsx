import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import { BlogLogoutButton } from "./SomeClientComponents"

const ProfileMenu = async () => {
    const supabase = await createClient()
    const { data } = await supabase.auth.getClaims()

    const user = data?.claims;

    return (
        <div>
            {user ?
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Avatar>
                            <AvatarImage src={user.user_metadata?.avatar} />
                            {/* <AvatarFallback>{user.user_metadata}</AvatarFallback> */}
                        </Avatar>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56">
                        <DropdownMenuLabel>Profile</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <ProfileMenuItems />
                        <DropdownMenuSeparator />
                        <DropdownMenuCheckboxItem>
                            <BlogLogoutButton />
                        </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                :
                <div className="flex gap-2">
                    <Button asChild size="sm" variant={"outline"}>
                        <Link href="/auth/login">Sign in</Link>
                    </Button>
                    <Button asChild size="sm" variant={"default"}>
                        <Link href="/auth/sign-up">Sign up</Link>
                    </Button>
                </div>
            }
        </div>
    )
}

export default ProfileMenu

const ProfileMenuItems = () => {
    const items = [
        { label: "Dashboard", href: "/blogs/dashboard" },
        { label: "Create Post", href: "/blogs/new" },
        { label: "Reading List", href: "/blogs/readinglist" },
    ]

    return (
        <>
            {items.map(item => (
                <DropdownMenuItem>
                    <Link href={item.href}>{item.label}</Link>
                </DropdownMenuItem>
            ))}
        </>
    )
}