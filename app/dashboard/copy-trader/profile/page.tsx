import ProfileDetails from "@/components/dashboard/ProfileDetails";

export default function CopyTraderProfilePage() {
  return <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-8">
    <h1 className="text-3xl font-bold">Your profile</h1>
    <ProfileDetails />
  </div>;
}
