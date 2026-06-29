import { Users, FolderKanban, Activity, ArrowUpRight } from 'lucide-react';

const stats = [
  { name: '总项目数', value: '12', icon: FolderKanban, change: '+2.1%', changeType: 'positive' },
  { name: '活跃用户', value: '45', icon: Users, change: '+5.4%', changeType: 'positive' },
  { name: '系统负载', value: '23%', icon: Activity, change: '-1.2%', changeType: 'negative' },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <div
            key={item.name}
            className="bg-white overflow-hidden shadow-sm rounded-xl border border-zinc-100"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                    <item.icon className="h-6 w-6 text-blue-600" aria-hidden="true" />
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-zinc-500 truncate">
                      {item.name}
                    </dt>
                    <dd className="flex items-baseline">
                      <div className="text-2xl font-semibold text-zinc-900">
                        {item.value}
                      </div>
                      <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                        item.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {item.changeType === 'positive' ? (
                          <ArrowUpRight className="self-center flex-shrink-0 h-4 w-4 text-green-500" aria-hidden="true" />
                        ) : null}
                        <span className="sr-only">
                          {item.changeType === 'positive' ? 'Increased by' : 'Decreased by'}
                        </span>
                        {item.change}
                      </div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart Placeholder */}
      <div className="bg-white rounded-xl shadow-sm border border-zinc-100 p-6">
        <h3 className="text-lg font-medium text-zinc-900 mb-4">项目活动趋势</h3>
        <div className="h-64 bg-zinc-50 rounded-lg border border-zinc-100 flex items-center justify-center">
          <p className="text-zinc-400 text-sm">图表区域占位</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-100">
          <h3 className="text-lg font-medium text-zinc-900">近期动态</h3>
        </div>
        <ul className="divide-y divide-zinc-100">
          {[1, 2, 3].map((i) => (
            <li key={i} className="px-6 py-4 hover:bg-zinc-50 transition-colors">
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-600 font-medium text-sm">U</span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    用户更新了项目状态
                  </p>
                  <p className="text-sm text-zinc-500 truncate">
                    项目「SaaS Admin 重构」已被标记为进行中
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    2小时前
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
