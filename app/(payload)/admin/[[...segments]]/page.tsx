import type { Metadata } from "next";
import { connection } from "next/server";
import config from "@payload-config";
import { generatePageMetadata, RootPage } from "@payloadcms/next/views";
import { importMap } from "../importMap";




type Args = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] }>;
};

/**
 * Every admin screen depends on who is signed in, so it renders per request. Waiting on connection()
 * first tells Next.js not to try prerendering it (that attempt failed on the login check and logged
 * an error on each admin visit).
 */
export async function generateMetadata({ params, searchParams }: Args): Promise<Metadata> {
  await connection();
  return generatePageMetadata({ config, params, searchParams });
}

export default async function Page({ params, searchParams }: Args) {
  await connection();
  return RootPage({ config, params, searchParams, importMap });
}
