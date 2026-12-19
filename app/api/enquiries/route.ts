import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";
import Enquiry from "../../../lib/Enquiry";

export const dynamic = "force-dynamic";

// GET: Fetch all enquiries (newest first)
export async function GET() {
  try {
    await connectDB();
    const enquiries = await Enquiry.find({}).sort({ createdAt: -1 });
    return NextResponse.json(enquiries, { status: 200 });
  } catch (error: any) {
    console.error("GET ENQUIRIES ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Save a new customer enquiry
export async function POST(request: Request) {
  try {
    const body = await request.json();
    await connectDB();

    const newEnquiry = await Enquiry.create({
      type: body.type || "product",
      customerName: body.customerName,
      customerContact: body.customerContact,
      message: body.message || "",
      items: Array.isArray(body.items) ? body.items : [],
      status: "new",
    });

    return NextResponse.json(newEnquiry, { status: 201 });
  } catch (error: any) {
    console.error("POST ENQUIRY ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH: Mark enquiry as 'new' or 'done'
export async function PATCH(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Enquiry ID not found" }, { status: 400 });
    }

    const body = await request.json();
    await connectDB();

    const updated = await Enquiry.findByIdAndUpdate(
      id,
      { status: body.status },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (error: any) {
    console.error("PATCH ENQUIRY ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Remove enquiry
export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Enquiry ID not found" }, { status: 400 });
    }

    await connectDB();
    await Enquiry.findByIdAndDelete(id);

    return NextResponse.json({ message: "Enquiry deleted" }, { status: 200 });
  } catch (error: any) {
    console.error("DELETE ENQUIRY ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
