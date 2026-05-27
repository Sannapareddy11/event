import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus } from "lucide-react";
import { StatusBadge } from "@/components/dashboard/StatusBadge";

export default function ModulePage({ title, subtitle, columns, data, addLabel, searchTerm, onSearchChange, onAddClick }) {
  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold break-words">{title}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground break-words">{subtitle}</p>
          </div>
          {addLabel && <Button size="sm" onClick={onAddClick} className="w-full sm:w-auto"><Plus className="h-4 w-4 mr-1" /> {addLabel}</Button>}
        </div>
      </div>
      <Card className="w-full">
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder={`Search ${title.toLowerCase()}...`} 
              className="pl-8 h-9 text-xs sm:text-sm" 
              value={searchTerm || ""}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
            <div className="min-w-[300px] sm:min-w-full">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b">
                    {columns.map((c, index) => (
                      <th 
                        key={c.key} 
                        className={`text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap ${
                          index > 1 && index < columns.length - 1 ? 'hidden sm:table-cell' : ''
                        }`}
                      >
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-muted/50">
                      {columns.map((c, index) => (
                        <td 
                          key={c.key} 
                          className={`py-2 px-2 sm:px-3 ${
                            index > 1 && index < columns.length - 1 ? 'hidden sm:table-cell' : ''
                          }`}
                        >
                          <div className={`max-w-[100px] xs:max-w-[120px] sm:max-w-none ${index === 0 ? 'truncate' : ''}`}>
                            {c.render ? c.render(row[c.key], row) : row[c.key]}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
