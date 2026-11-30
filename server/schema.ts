import {sqliteTable,text,integer,blob,index} from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('multiplayer_rooms',{
 code:text('code').primaryKey(),revision:integer('revision').notNull(),body:blob('body',{mode:'buffer'}).notNull(),updated:integer('updated').notNull()
},table=>[index('multiplayer_rooms_updated').on(table.updated)]);
export const limits=sqliteTable('multiplayer_limits',{
 bucket:text('bucket').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull()
},table=>[index('multiplayer_limits_expires').on(table.expires)]);
