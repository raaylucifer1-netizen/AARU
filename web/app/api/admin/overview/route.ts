import { NextRequest } from "next/server";
import { GET as getUsers } from "../users/route";

export async function GET(request: NextRequest) {
  return getUsers(request);
}
