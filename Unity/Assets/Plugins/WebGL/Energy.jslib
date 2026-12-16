mergeInto(LibraryManager.library, {
 EKChoose: function(ptr) {
   var id = UTF8ToString(ptr);
   window.dispatchEvent(new CustomEvent("energie:selection",{
     detail:{version:1,type:"appliance:selected",id:id}
   }));
 },
 EKHover: function(ptr) {
   window.dispatchEvent(new CustomEvent("energie:hover",{
     detail:{version:1,type:"appliance:hovered",id:UTF8ToString(ptr)||null}
   }));
 }
});
