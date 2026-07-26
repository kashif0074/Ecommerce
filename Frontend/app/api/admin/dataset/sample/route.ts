import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth";

export const runtime = "nodejs";

const SAMPLE_CSV = `Product_Name,Category,Gender,Color,Sleeve_Type,Material,Combo_Item,Price,Discount_Pct,City,Sales
Slim Fit Blue Jeans,Jeans,Male,Blue,Not Specified,Denim,Single,2437.72,8.5,Islamabad,295
Classic Cotton Tee,T-Shirt,Unisex,Black,Half Sleeve,Cotton,Single,899.0,15.0,Karachi,640
Sports Sneakers,Shoes,Male,White,Not Specified,Synthetic,Single,5299.0,12.0,Lahore,420
White Ankle Socks,Socks,Male,White,Not Specified,Cotton,Single,299.0,5.0,Faisalabad,1200
Navy Blue Shorts,Shorts,Male,Navy,Not Specified,Jersey,Single,799.0,10.0,Islamabad,380
`;

export async function GET(request: NextRequest) {
  try {
    const authUser = authenticateRequest(request);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authUser.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 },
      );
    }

    return new NextResponse(SAMPLE_CSV, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="dataset_sample.csv"',
      },
    });
  } catch (error) {
    console.error("Sample CSV download error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
