import { trustedOrigins } from './origins'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { database } from '@workspace/data/client'
import * as schema from '@workspace/data/schema'
import { emailOTP, jwt } from 'better-auth/plugins'
import { mcp } from '@better-auth/mcp'
import { APIError } from 'better-auth/api'
import { emailEnabled } from './runtime/configuration'
import type { Env } from './env'

const otpLifetimeMinutes = 5
export const workspaceScope = 'workspace'
const connectorScopes = [workspaceScope, 'offline_access']
export const mcpResource = (env: Env) => new URL('/mcp', env.API_URL).href

export function createAuth(env: Env) {
	return betterAuth({
		appName: 'Cloudflare Starter',
		database: drizzleAdapter(database(env.DB), {
			provider: 'sqlite',
			schema,
		}),
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.API_URL,
		trustedOrigins: trustedOrigins(env.ALLOWED_ORIGINS),
		user: { modelName: 'users' },
		session: {
			modelName: 'sessions',
			expiresIn: 60 * 60 * 24 * 7,
			updateAge: 60 * 60 * 24,
			cookieCache: { enabled: false },
		},
		account: { modelName: 'accounts', accountLinking: { enabled: false } },
		verification: { modelName: 'verifications', storeInDatabase: true },
		emailAndPassword: { enabled: false },
		disabledPaths: ['/token'],
		plugins: [
			emailOTP({
				storeOTP: 'hashed',
				expiresIn: otpLifetimeMinutes * 60,
				async sendVerificationOTP({ email, otp, type }) {
					if (type !== 'sign-in') throw new APIError('BAD_REQUEST')
					if (!emailEnabled(env) || !env.EMAIL || !env.EMAIL_FROM)
						throw new APIError('SERVICE_UNAVAILABLE', { message: 'Email sign-in is unavailable' })
					try {
						await env.EMAIL.send({
							from: env.EMAIL_FROM,
							to: email,
							subject: 'Your sign-in code',
							text: `Your sign-in code is ${otp}. It expires in ${otpLifetimeMinutes} minutes.`,
						})
					} catch {
						throw new APIError('SERVICE_UNAVAILABLE', {
							message: 'Email delivery could not be confirmed',
						})
					}
				},
			}),
			jwt({ disableSettingJwtHeader: true }),
			mcp({
				loginPage: new URL('/login', env.DASHBOARD_URL).href,
				consentPage: new URL('/connect', env.DASHBOARD_URL).href,
				resource: mcpResource(env),
				scopes: connectorScopes,
				grantTypes: ['authorization_code', 'refresh_token'],
				allowDynamicClientRegistration: true,
				allowUnauthenticatedClientRegistration: true,
				clientRegistrationDefaultScopes: connectorScopes,
			}),
		],
		rateLimit: {
			enabled: true,
			storage: 'database',
			window: 60,
			max: 30,
			// Page guards read the session on every navigation; keep login attempts stricter.
			customRules: { '/get-session': { window: 60, max: 120 } },
			modelName: 'auth_rate_limits',
		},
		advanced: {
			ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
			cookiePrefix: 'starter',
			defaultCookieAttributes: {
				httpOnly: true,
				sameSite: 'lax',
				secure: env.API_URL.startsWith('https:'),
			},
		},
	})
}
