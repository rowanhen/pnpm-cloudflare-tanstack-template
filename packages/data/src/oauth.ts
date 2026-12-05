import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core'
import { users, sessions } from './identity'
import { date, id } from './columns'

export const jwks = sqliteTable('jwks', {
	id: id(),
	publicKey: text().notNull(),
	privateKey: text().notNull(),
	createdAt: date().notNull(),
	expiresAt: date(),
	alg: text(),
	crv: text(),
})

export const oauthClient = sqliteTable(
	'oauthClient',
	{
		id: id(),
		clientId: text().notNull().unique(),
		clientSecret: text(),
		clientDiscoveryId: text(),
		disabled: integer({ mode: 'boolean' }).default(false),
		skipConsent: integer({ mode: 'boolean' }),
		enableEndSession: integer({ mode: 'boolean' }),
		subjectType: text(),
		scopes: text({ mode: 'json' }).$type<string[]>(),
		clientCredentialsScopes: text({ mode: 'json' }).$type<string[]>().default([]),
		userId: text().references(() => users.id, { onDelete: 'cascade' }),
		createdAt: date(),
		updatedAt: date(),
		name: text(),
		uri: text(),
		icon: text(),
		contacts: text({ mode: 'json' }).$type<string[]>(),
		tos: text(),
		policy: text(),
		softwareId: text(),
		softwareVersion: text(),
		softwareStatement: text(),
		redirectUris: text({ mode: 'json' }).$type<string[]>().notNull(),
		postLogoutRedirectUris: text({ mode: 'json' }).$type<string[]>(),
		backchannelLogoutUri: text(),
		backchannelLogoutSessionRequired: integer({ mode: 'boolean' }),
		tokenEndpointAuthMethod: text(),
		applicationType: text(),
		jwks: text(),
		jwksUri: text(),
		grantTypes: text({ mode: 'json' }).$type<string[]>(),
		responseTypes: text({ mode: 'json' }).$type<string[]>(),
		requirePKCE: integer({ mode: 'boolean' }),
		dpopBoundAccessTokens: integer({ mode: 'boolean' }).default(false),
		referenceId: text(),
		metadata: text({ mode: 'json' }),
	},
	(t) => [index('oauthClient_userId_idx').on(t.userId)],
)

export const oauthResource = sqliteTable('oauthResource', {
	id: id(),
	identifier: text().notNull().unique(),
	name: text().notNull(),
	accessTokenTtl: integer(),
	refreshTokenTtl: integer(),
	signingAlgorithm: text(),
	signingKeyId: text(),
	allowedScopes: text({ mode: 'json' }).$type<string[]>(),
	customClaims: text({ mode: 'json' }),
	dpopBoundAccessTokensRequired: integer({ mode: 'boolean' }).default(false),
	disabled: integer({ mode: 'boolean' }).default(false),
	createdAt: date(),
	updatedAt: date(),
	policyVersion: integer().default(1),
	metadata: text({ mode: 'json' }),
})

export const oauthClientResource = sqliteTable(
	'oauthClientResource',
	{
		id: id(),
		clientId: text()
			.notNull()
			.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
		resourceId: text()
			.notNull()
			.references(() => oauthResource.identifier, { onDelete: 'cascade' }),
		metadata: text({ mode: 'json' }),
		createdAt: date(),
	},
	(t) => [
		index('oauthClientResource_clientId_idx').on(t.clientId),
		index('oauthClientResource_resourceId_idx').on(t.resourceId),
	],
)

export const oauthRefreshToken = sqliteTable(
	'oauthRefreshToken',
	{
		id: id(),
		token: text().notNull().unique(),
		clientId: text()
			.notNull()
			.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
		sessionId: text().references(() => sessions.id, { onDelete: 'set null' }),
		userId: text()
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		referenceId: text(),
		authorizationCodeId: text(),
		resources: text({ mode: 'json' }).$type<string[]>(),
		requestedUserInfoClaims: text({ mode: 'json' }).$type<string[]>(),
		expiresAt: date().notNull(),
		createdAt: date().notNull(),
		revoked: date(),
		rotatedAt: date(),
		rotationReplayResponse: text(),
		rotationReplayExpiresAt: date(),
		authTime: date(),
		confirmation: text({ mode: 'json' }),
		scopes: text({ mode: 'json' }).$type<string[]>().notNull(),
	},
	(t) => [
		index('oauthRefreshToken_clientId_idx').on(t.clientId),
		index('oauthRefreshToken_sessionId_idx').on(t.sessionId),
		index('oauthRefreshToken_userId_idx').on(t.userId),
		index('oauthRefreshToken_authorizationCodeId_idx').on(t.authorizationCodeId),
	],
)

export const oauthAccessToken = sqliteTable(
	'oauthAccessToken',
	{
		id: id(),
		token: text().notNull().unique(),
		clientId: text()
			.notNull()
			.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
		sessionId: text().references(() => sessions.id, { onDelete: 'set null' }),
		userId: text().references(() => users.id, { onDelete: 'cascade' }),
		referenceId: text(),
		authorizationCodeId: text(),
		resources: text({ mode: 'json' }).$type<string[]>(),
		requestedUserInfoClaims: text({ mode: 'json' }).$type<string[]>(),
		refreshId: text().references(() => oauthRefreshToken.id, { onDelete: 'cascade' }),
		expiresAt: date().notNull(),
		createdAt: date().notNull(),
		revoked: date(),
		confirmation: text({ mode: 'json' }),
		scopes: text({ mode: 'json' }).$type<string[]>().notNull(),
	},
	(t) => [
		index('oauthAccessToken_clientId_idx').on(t.clientId),
		index('oauthAccessToken_sessionId_idx').on(t.sessionId),
		index('oauthAccessToken_userId_idx').on(t.userId),
		index('oauthAccessToken_authorizationCodeId_idx').on(t.authorizationCodeId),
		index('oauthAccessToken_refreshId_idx').on(t.refreshId),
	],
)

export const oauthConsent = sqliteTable(
	'oauthConsent',
	{
		id: id(),
		clientId: text()
			.notNull()
			.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
		userId: text().references(() => users.id, { onDelete: 'cascade' }),
		referenceId: text(),
		resources: text({ mode: 'json' }).$type<string[]>(),
		requestedUserInfoClaims: text({ mode: 'json' }).$type<string[]>(),
		scopes: text({ mode: 'json' }).$type<string[]>().notNull(),
		createdAt: date().notNull(),
		updatedAt: date().notNull(),
	},
	(t) => [
		index('oauthConsent_clientId_idx').on(t.clientId),
		index('oauthConsent_userId_idx').on(t.userId),
	],
)

export const oauthClientAssertion = sqliteTable('oauthClientAssertion', {
	id: id(),
	expiresAt: date().notNull(),
})
