import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
export async function GET(){if(!(await requireSuperAdmin()))return NextResponse.json({error:"unauthorized"},{status:401});const items=await prisma.tasbeeh.findMany({orderBy:{order:"asc"}});return NextResponse.json(items);}
export async function POST(req:Request){if(!(await requireSuperAdmin()))return NextResponse.json({error:"unauthorized"},{status:401});const data=await req.json();const item=await prisma.tasbeeh.create({data});return NextResponse.json(item);}
