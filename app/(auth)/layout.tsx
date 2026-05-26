export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-100 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-teal-700">개신클럽</h1>
          <p className="text-sm text-gray-500 mt-1">충북대학교 동아리 커뮤니티</p>
        </div>
        {children}
      </div>
    </div>
  )
}
