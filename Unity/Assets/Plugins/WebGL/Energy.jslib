mergeInto(LibraryManager.library, {
 EKChoose: function(ptr) {
   var id = UTF8ToString(ptr);
   window.dispatchEvent(new CustomEvent("energie:selection",{
     detail:{version:1,type:"appliance:selected",id:id}
   }));
 }
});
