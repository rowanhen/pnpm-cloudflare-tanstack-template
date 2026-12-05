import { FormSwitch } from '@leitware/composables'
import { ThemeProvider, useTheme } from 'next-themes'
import type { ReactNode } from 'react'
import { useHydrated } from '../hooks/use-hydrated'

export function AppTheme({ children }: { children: ReactNode }) {
	return <ThemeProvider attribute="class">{children}</ThemeProvider>
}

export function ThemeSwitch({ label = 'Dark mode' }: { label?: string }) {
	const { resolvedTheme, setTheme } = useTheme()
	const hydrated = useHydrated()
	return (
		<FormSwitch
			className="w-auto whitespace-nowrap"
			label={label}
			checked={hydrated && resolvedTheme === 'dark'}
			disabled={!hydrated}
			onCheckedChange={(dark) => setTheme(dark ? 'dark' : 'light')}
		/>
	)
}
